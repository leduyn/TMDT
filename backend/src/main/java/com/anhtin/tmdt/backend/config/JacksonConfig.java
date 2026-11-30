package com.anhtin.tmdt.backend.config;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.databind.SerializationFeature;
import org.springframework.boot.autoconfigure.jackson.Jackson2ObjectMapperBuilderCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class JacksonConfig {

    @JsonIgnoreProperties(value = {"hibernateLazyInitializer", "handler", "byteBuddyInterceptor", "cglibLazyInitializer"}, ignoreUnknown = true)
    private static abstract class HibernateProxyMixin {}

    @Bean
    public Jackson2ObjectMapperBuilderCustomizer jacksonCustomizer() {
        return builder -> {
            builder.featuresToDisable(SerializationFeature.FAIL_ON_EMPTY_BEANS);
            builder.mixIn(Object.class, HibernateProxyMixin.class);
        };
    }
}
