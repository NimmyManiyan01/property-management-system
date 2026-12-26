package com.kaizen.pma.config;

import jakarta.servlet.DispatcherType;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;

@Configuration
@Profile("demo")
public class LocalSecurity {
    @Bean
    UserDetailsService localUsers(@Value("${kaizen.demo.password}") String password) {
        if (password.length() < 12) {
            throw new IllegalArgumentException("KAIZEN_DEMO_PASSWORD must have at least 12 characters");
        }
        String encoded = PasswordEncoderFactories.createDelegatingPasswordEncoder().encode(password);
        return new InMemoryUserDetailsManager(
            User.withUsername("tariq").password(encoded).roles("TENANT").build(),
            User.withUsername("amina").password(encoded).roles("TENANT").build(),
            User.withUsername("shriya").password(encoded).roles("PROPERTY_AGENT").build(),
            User.withUsername("omar").password(encoded).roles("PROPERTY_AGENT").build(),
            User.withUsername("pending").password(encoded).roles("PROPERTY_AGENT").build(),
            User.withUsername("owner").password(encoded).roles("OWNER").build(),
            User.withUsername("admin").password(encoded).roles("COMPANY_ADMIN").build()
        );
    }

    @Bean
    SecurityFilterChain localChain(HttpSecurity http) throws Exception {
        return http.authorizeHttpRequests(rules -> rules
                .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                .requestMatchers("/api/v1/session/csrf", "/api/v1/session/login", "/api/v1/public/agent-profile/**",
                    "/swagger-ui/**", "/swagger-ui.html", "/v3/api-docs/**").permitAll()
                .requestMatchers("/api/v1/agent/**").hasRole("PROPERTY_AGENT")
                .requestMatchers("/api/v1/tenant/**").hasRole("TENANT")
                .requestMatchers("/api/v1/agent-review/**").hasAnyRole("OWNER", "COMPANY_ADMIN")
                .anyRequest().denyAll())
            .exceptionHandling(errors -> errors.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
            .formLogin(login -> login.loginProcessingUrl("/api/v1/session/login")
                .successHandler((request, response, authentication) -> response.setStatus(204))
                .failureHandler((request, response, exception) -> response.setStatus(401))
                .permitAll())
            .logout(logout -> logout.logoutUrl("/api/v1/session/logout")
                .deleteCookies("KAIZEN_AGENT_SESSION")
                .logoutSuccessHandler((request, response, authentication) -> response.setStatus(204)))
            .build();
    }
}
