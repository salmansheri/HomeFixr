package com.homefixr.backend.common.files;

import com.homefixr.backend.common.error.ApiException;
import com.homefixr.backend.common.error.ErrorCode;
import com.homefixr.backend.common.error.NotFoundException;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Arrays;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

/**
 * Uploaded files on local disk (Milestone 1 decision; swap for object storage before deploying).
 * The file type is checked from its first bytes, not from what the client claims.
 */
@Service
public class FileService {

    public record Download(StoredFile file, Resource resource) {}

    private final StoredFileRepository files;
    private final Path root;

    FileService(StoredFileRepository files, @Value("${homefixr.files.local-dir}") String localDir) throws IOException {
        this.files = files;
        this.root = Path.of(localDir).toAbsolutePath().normalize();
        Files.createDirectories(root);
    }

    @Transactional
    public StoredFile upload(UUID ownerId, FileKind kind, MultipartFile upload) {
        if (upload == null || upload.isEmpty()) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "Choose a file to upload.");
        }
        String type = sniff(upload);
        if (type == null || !kind.allowedTypes().contains(type)) {
            throw new ApiException(ErrorCode.UNSUPPORTED_FILE_TYPE, kind == FileKind.ID_DOCUMENT
                    ? "Upload a JPG, PNG, WebP or PDF file."
                    : "Upload a JPG, PNG or WebP image.");
        }
        String key = UUID.randomUUID() + extension(type);
        Path target = root.resolve(key);
        try (InputStream in = upload.getInputStream()) {
            Files.copy(in, target, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            throw new UncheckedIOException("Could not store upload", e);
        }
        return files.save(new StoredFile(ownerId, kind, type, upload.getSize(), key));
    }

    /** Restricted files (ID documents) are visible to their owner and admins only; others to any signed-in user. */
    @Transactional(readOnly = true)
    public Download open(UUID fileId, UUID viewerId, boolean viewerIsAdmin) {
        StoredFile file = files.findById(fileId).orElseThrow(() -> new NotFoundException("File not found."));
        if (file.getKind().restricted() && !viewerIsAdmin && !file.getOwnerId().equals(viewerId)) {
            throw new NotFoundException("File not found.");
        }
        Path path = root.resolve(file.getStorageKey()).normalize();
        if (!path.startsWith(root) || !Files.exists(path)) {
            throw new NotFoundException("File not found.");
        }
        return new Download(file, new FileSystemResource(path));
    }

    /** For other modules: the file must exist, belong to {@code ownerId} and be of {@code kind}. */
    @Transactional(readOnly = true)
    public void requireOwned(UUID fileId, UUID ownerId, FileKind kind) {
        boolean ok = files.findById(fileId)
                .filter(f -> f.getOwnerId().equals(ownerId) && f.getKind() == kind)
                .isPresent();
        if (!ok) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED,
                    "Upload the %s again.".formatted(kind.name().toLowerCase().replace('_', ' ')));
        }
    }

    private static String sniff(MultipartFile upload) {
        byte[] head = new byte[12];
        int read;
        try (InputStream in = upload.getInputStream()) {
            read = in.readNBytes(head, 0, head.length);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        if (read >= 3 && (head[0] & 0xFF) == 0xFF && (head[1] & 0xFF) == 0xD8 && (head[2] & 0xFF) == 0xFF) {
            return "image/jpeg";
        }
        if (read >= 8 && Arrays.equals(Arrays.copyOf(head, 8),
                new byte[] {(byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n'})) {
            return "image/png";
        }
        if (read >= 12 && head[0] == 'R' && head[1] == 'I' && head[2] == 'F' && head[3] == 'F'
                && head[8] == 'W' && head[9] == 'E' && head[10] == 'B' && head[11] == 'P') {
            return "image/webp";
        }
        if (read >= 4 && head[0] == '%' && head[1] == 'P' && head[2] == 'D' && head[3] == 'F') {
            return "application/pdf";
        }
        return null;
    }

    private static String extension(String type) {
        return switch (type) {
            case "image/jpeg" -> ".jpg";
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            case "application/pdf" -> ".pdf";
            default -> "";
        };
    }
}
