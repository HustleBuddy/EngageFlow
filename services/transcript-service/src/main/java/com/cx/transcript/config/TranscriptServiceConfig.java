package com.cx.transcript.config;

import com.cx.shared.observability.CorrelationFilter;
import com.cx.transcript.application.port.in.GetTranscriptUseCase;
import com.cx.transcript.application.port.in.IngestTranscriptEventUseCase;
import com.cx.transcript.application.port.out.TranscriptRepositoryPort;
import com.cx.transcript.application.usecase.GetTranscriptService;
import com.cx.transcript.application.usecase.IngestTranscriptEventService;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class TranscriptServiceConfig {

    @Bean
    public IngestTranscriptEventUseCase ingestTranscriptEventUseCase(TranscriptRepositoryPort repositoryPort) {
        return new IngestTranscriptEventService(repositoryPort);
    }

    @Bean
    public GetTranscriptUseCase getTranscriptUseCase(TranscriptRepositoryPort repositoryPort) {
        return new GetTranscriptService(repositoryPort);
    }

    @Bean
    public FilterRegistrationBean<CorrelationFilter> correlationFilter() {
        FilterRegistrationBean<CorrelationFilter> registrationBean = new FilterRegistrationBean<>();
        registrationBean.setFilter(new CorrelationFilter());
        registrationBean.addUrlPatterns("/api/*");
        registrationBean.setOrder(1); // Set high priority to inject correlation context early
        return registrationBean;
    }
}
