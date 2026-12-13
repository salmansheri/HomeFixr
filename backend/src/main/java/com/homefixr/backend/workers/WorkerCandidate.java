package com.homefixr.backend.workers;

import java.util.UUID;

/** A worker who could take a job at a location, with the straight-line distance in metres. */
public record WorkerCandidate(UUID workerId, String fullName, String phone, boolean available, int distanceMetres) {}
