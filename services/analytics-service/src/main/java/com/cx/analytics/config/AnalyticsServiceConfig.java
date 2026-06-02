package com.cx.analytics.config;

import com.cx.analytics.application.port.in.GetMetricsUseCase;
import com.cx.analytics.application.port.out.MetricsRepositoryPort;
import com.cx.analytics.application.usecase.GetMetricsService;
import com.cx.shared.observability.CorrelationFilter;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class AnalyticsServiceConfig {

    @Bean
    public GetMetricsUseCase getMetricsUseCase(MetricsRepositoryPort repositoryPort) {
        return new GetMetricsService(repositoryPort);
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
