package com.homefixr.backend.common.files;

import com.homefixr.backend.common.security.UserAuthentication;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.time.Duration;
import java.util.UUID;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@Tag(name = "Files")
@RestController
@RequestMapping("/api/v1/files")
public class FileController {

    public record FileResponse(UUID id, FileKind kind, String contentType, long sizeBytes) {

        static FileResponse from(StoredFile f) {
            return new FileResponse(f.getId(), f.getKind(), f.getContentType(), f.getSizeBytes());
        }
    }

    private final FileService files;

    FileController(FileService files) {
        this.files = files;
    }

    @Operation(summary = "Upload a file", description = "Images up to 5 MB; ID documents may also be PDF.")
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public FileResponse upload(UserAuthentication auth, @RequestParam FileKind kind,
                               @RequestParam("file") MultipartFile file) {
        return FileResponse.from(files.upload(auth.getPrincipal(), kind, file));
    }

    @Operation(summary = "Download a file", description = "ID documents only for their owner and admins.")
    @GetMapping("/{id}")
    public ResponseEntity<Resource> download(UserAuthentication auth, @PathVariable UUID id) {
        FileService.Download d = files.open(id, auth.getPrincipal(), auth.hasRole("ADMIN"));
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(d.file().getContentType()))
                .contentLength(d.file().getSizeBytes())
                .cacheControl(CacheControl.maxAge(Duration.ofHours(1)).cachePrivate())
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.inline().build().toString())
                .header("X-Content-Type-Options", "nosniff")
                .body(d.resource());
    }
}
