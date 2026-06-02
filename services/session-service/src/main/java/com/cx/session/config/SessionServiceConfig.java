package com.cx.session.config;

import com.cx.session.application.port.in.CreateCustomerSessionUseCase;
import com.cx.session.application.port.in.GetEngagementSessionUseCase;
import com.cx.session.application.port.in.JoinEngagementSessionUseCase;
import com.cx.session.application.port.out.EngagementSessionRepositoryPort;
import com.cx.session.application.port.out.IdempotencyPort;
import com.cx.session.application.port.out.SessionCachePort;
import com.cx.session.application.usecase.CreateCustomerSessionService;
import com.cx.session.application.usecase.GetEngagementSessionService;
import com.cx.session.application.usecase.JoinEngagementSessionService;
import com.cx.shared.observability.CorrelationFilter;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.core.KafkaOperations;

import org.springframework.transaction.PlatformTransactionManager;

@Configuration
public class SessionServiceConfig {

    @Bean
    public CreateCustomerSessionUseCase createCustomerSessionUseCase(
            EngagementSessionRepositoryPort repositoryPort,
            SessionCachePort cachePort,
            IdempotencyPort idempotencyPort,
            KafkaOperations<String, Object> kafkaTemplate) {
        return new CreateCustomerSessionService(repositoryPort, cachePort, idempotencyPort, kafkaTemplate);
    }

    @Bean
    public GetEngagementSessionUseCase getEngagementSessionUseCase(
            EngagementSessionRepositoryPort repositoryPort,
            SessionCachePort cachePort) {
        return new GetEngagementSessionService(repositoryPort, cachePort);
    }

    @Bean
    public JoinEngagementSessionUseCase joinEngagementSessionUseCase(
            EngagementSessionRepositoryPort repositoryPort,
            SessionCachePort cachePort) {
        return new JoinEngagementSessionService(repositoryPort, cachePort);
    }

    @Bean
    public com.cx.session.application.port.in.GenerateJitsiJoinInfoUseCase generateJitsiJoinInfoUseCase(
            EngagementSessionRepositoryPort repositoryPort,
            SessionCachePort cachePort,
            com.cx.session.adapter.out.jitsi.JitsiJwtService jitsiJwtService,
            PlatformTransactionManager transactionManager) {
        return new com.cx.session.application.usecase.GenerateJitsiJoinInfoService(
                repositoryPort, cachePort, jitsiJwtService, transactionManager);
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
