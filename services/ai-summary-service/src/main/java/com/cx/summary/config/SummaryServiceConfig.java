package com.cx.summary.config;

import com.cx.shared.observability.CorrelationFilter;
import com.cx.summary.application.port.in.GenerateSummaryUseCase;
import com.cx.summary.application.port.in.GetSummaryUseCase;
import com.cx.summary.application.port.out.LlmPort;
import com.cx.summary.application.port.out.SummaryRepositoryPort;
import com.cx.summary.application.usecase.GenerateSummaryService;
import com.cx.summary.application.usecase.GetSummaryService;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class SummaryServiceConfig {

    @Bean
    public GenerateSummaryUseCase generateSummaryUseCase(SummaryRepositoryPort repositoryPort, LlmPort llmPort, org.springframework.kafka.core.KafkaOperations<String, Object> kafkaTemplate) {
        return new GenerateSummaryService(repositoryPort, llmPort, kafkaTemplate);
    }

    @Bean
    public GetSummaryUseCase getSummaryUseCase(SummaryRepositoryPort repositoryPort) {
        return new GetSummaryService(repositoryPort);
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
