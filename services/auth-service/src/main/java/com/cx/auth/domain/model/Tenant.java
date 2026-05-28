package com.cx.auth.domain.model;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

public class Tenant {
    private final UUID id;
    private final String name;
    private String status;
    private final Instant createdAt;
    private Instant updatedAt;

    public Tenant(UUID id, String name) {
        this.id = Objects.requireNonNull(id, "Tenant ID cannot be null");
        this.name = Objects.requireNonNull(name, "Tenant name cannot be null");
        this.status = "ACTIVE";
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    public Tenant(UUID id, String name, String status, Instant createdAt, Instant updatedAt) {
        this.id = id;
        this.name = name;
        this.status = status;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public void suspend() {
        this.status = "SUSPENDED";
        this.updatedAt = Instant.now();
    }

    public void activate() {
        this.status = "ACTIVE";
        this.updatedAt = Instant.now();
    }

    public boolean isActive() {
        return "ACTIVE".equalsIgnoreCase(this.status);
    }

    public UUID getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getStatus() {
        return status;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
