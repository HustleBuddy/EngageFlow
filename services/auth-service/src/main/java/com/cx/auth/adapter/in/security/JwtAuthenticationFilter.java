package com.cx.auth.adapter.in.security;

import com.cx.shared.kernel.TenantContext;
import com.cx.shared.kernel.TenantId;
import com.cx.shared.security.JwtTokenProvider;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.web.filter.OncePerRequestFilter;
import java.io.IOException;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

public class JwtAuthenticationFilter extends OncePerRequestFilter {
    private static final Logger log = LoggerFactory.getLogger(JwtAuthenticationFilter.class);

    private static final String AUTHORIZATION_HEADER = "Authorization";
    private static final String BEARER_PREFIX = "Bearer ";
    private static final String TENANT_ID_MDC = "tenantId";

    private final JwtTokenProvider jwtTokenProvider;

    public JwtAuthenticationFilter(JwtTokenProvider jwtTokenProvider) {
        this.jwtTokenProvider = jwtTokenProvider;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        try {
            String jwt = parseJwt(request);
            if (jwt != null && jwtTokenProvider.validateToken(jwt)) {
                String username = jwtTokenProvider.getClaims(jwt).getSubject();
                Optional<String> tenantIdOpt = jwtTokenProvider.getTenantId(jwt);
                List<String> roles = jwtTokenProvider.getRoles(jwt);

                if (username != null && tenantIdOpt.isPresent()) {
                    String tenantIdStr = tenantIdOpt.get();

                    // Set ThreadLocal TenantContext from verified JWT claims
                    TenantContext.setTenantId(TenantId.fromString(tenantIdStr));
                    MDC.put(TENANT_ID_MDC, tenantIdStr);

                    // Map roles to Spring Security simple granted authorities (prefixed with ROLE_)
                    List<SimpleGrantedAuthority> authorities = roles.stream()
                            .map(role -> {
                                String prefixedRole = role.startsWith("ROLE_") ? role : "ROLE_" + role;
                                return new SimpleGrantedAuthority(prefixedRole);
                            })
                            .collect(Collectors.toList());

                    UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                            username, null, authorities
                    );
                    authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));

                    SecurityContextHolder.getContext().setAuthentication(authentication);
                    log.debug("Stateless JWT authentication established for user: {} under tenant: {} with roles: {}",
                            username, tenantIdStr, roles);
                }
            }
        } catch (Exception e) {
            log.error("Could not set user authentication in stateless security context", e);
        }

        filterChain.doFilter(request, response);
    }

    private String parseJwt(HttpServletRequest request) {
        String headerAuth = request.getHeader(AUTHORIZATION_HEADER);
        if (headerAuth != null && headerAuth.startsWith(BEARER_PREFIX)) {
            return headerAuth.substring(BEARER_PREFIX.length());
        }
        return null;
    }
}
