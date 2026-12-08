package com.cx.recording.adapter.out.storage;

import com.cx.recording.application.port.out.StoragePort;
import com.cx.shared.kernel.TenantContext;
import com.cx.shared.kernel.TenantId;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;
import software.amazon.awssdk.services.s3.presigner.model.PresignedGetObjectRequest;
import java.time.Duration;
import java.util.UUID;

@Component
public class MinioStorageAdapter implements StoragePort {
    private final S3Client s3Client;
    private final S3Presigner s3Presigner;

    @Value("${minio.bucket}")
    private String bucket;

    public MinioStorageAdapter(S3Client s3Client, S3Presigner s3Presigner) {
        this.s3Client = s3Client;
        this.s3Presigner = s3Presigner;
    }

    @Override
    public String uploadRecording(UUID sessionId, byte[] data, String fileName) {
        TenantId tenantId = TenantContext.requireTenantId();

        // Path convention: tenant/{tenantId}/session/{sessionId}/recording/{fileName}
        String objectKey = String.format("tenant/%s/session/%s/recording/%s", 
                tenantId.toString(), sessionId.toString(), fileName);

        PutObjectRequest putObjectRequest = PutObjectRequest.builder()
                .bucket(bucket)
                .key(objectKey)
                .contentType("video/mp4")
                .build();

        s3Client.putObject(putObjectRequest, RequestBody.fromBytes(data));

        return objectKey;
    }

    @Override
    public String generatePresignedUrl(String objectKey) {
        GetObjectPresignRequest getObjectPresignRequest = GetObjectPresignRequest.builder()
                .signatureDuration(Duration.ofMinutes(15))
                .getObjectRequest(builder -> builder.bucket(bucket).key(objectKey).build())
                .build();

        PresignedGetObjectRequest presignedGetObjectRequest = s3Presigner.presignGetObject(getObjectPresignRequest);
        return presignedGetObjectRequest.url().toString();
    }
}
