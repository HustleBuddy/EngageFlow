package com.cx.recording.config;

import com.cx.recording.application.port.in.GetRecordingsUseCase;
import com.cx.recording.application.port.in.StartRecordingUseCase;
import com.cx.recording.application.port.in.StopRecordingUseCase;
import com.cx.recording.application.port.out.RecordingRepositoryPort;
import com.cx.recording.application.port.out.StoragePort;
import com.cx.recording.application.usecase.GetRecordingsService;
import com.cx.recording.application.usecase.StartRecordingService;
import com.cx.recording.application.usecase.StopRecordingService;
import com.cx.shared.observability.CorrelationFilter;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RecordingServiceConfig {

    @Bean
    public StartRecordingUseCase startRecordingUseCase(RecordingRepositoryPort repositoryPort, org.springframework.kafka.core.KafkaOperations<String, Object> kafkaTemplate) {
        return new StartRecordingService(repositoryPort, kafkaTemplate);
    }

    @Bean
    public StopRecordingUseCase stopRecordingUseCase(RecordingRepositoryPort repositoryPort, StoragePort storagePort, org.springframework.kafka.core.KafkaOperations<String, Object> kafkaTemplate) {
        return new StopRecordingService(repositoryPort, storagePort, kafkaTemplate);
    }

    @Bean
    public GetRecordingsUseCase getRecordingsUseCase(RecordingRepositoryPort repositoryPort, StoragePort storagePort) {
        return new GetRecordingsService(repositoryPort, storagePort);
    }

    @Bean
    public FilterRegistrationBean<CorrelationFilter> correlationFilter() {
        FilterRegistrationBean<CorrelationFilter> registrationBean = new FilterRegistrationBean<>();
        registrationBean.setFilter(new CorrelationFilter());
        registrationBean.addUrlPatterns("/api/*");
        registrationBean.setOrder(1); // Inject correlation context early
        return registrationBean;
    }
}
