package com.example.reader_service.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.*;

@Configuration
public class CorsConfig implements WebMvcConfigurer {
  private final String[] origins;
  private final AccessInterceptor access;

  public CorsConfig(@Value("${app.cors.origins}") String[] origins, AccessInterceptor access) {
    this.origins = origins;
    this.access = access;
  }

  public void addCorsMappings(CorsRegistry r) {
    r.addMapping("/api/**")
        .allowedOrigins(origins)
        .allowedMethods("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
        .allowedHeaders(
            "Accept",
            "Content-Type",
            "Authorization",
            "Idempotency-Key",
            "ngrok-skip-browser-warning")
        .maxAge(3600);
  }

  public void addInterceptors(InterceptorRegistry r) {
    r.addInterceptor(access).addPathPatterns("/api/**", "/internal/**");
  }
}
