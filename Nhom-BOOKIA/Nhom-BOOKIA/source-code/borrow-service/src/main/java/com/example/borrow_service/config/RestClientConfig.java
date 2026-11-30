package com.example.borrow_service.config;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.cloud.client.loadbalancer.LoadBalanced;
import org.springframework.context.annotation.*;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

@Configuration
public class RestClientConfig {
  private final String key;
  private final int timeout;
  private final ObjectProvider<RestClient.Builder> builders;

  public RestClientConfig(
      @Value("${app.security.internal-key}") String key,
      @Value("${app.http.timeout-ms:3000}") int timeout,
      ObjectProvider<RestClient.Builder> builders) {
    this.key = key;
    this.timeout = timeout;
    this.builders = builders;
  }

  /**
   * Service Discovery: khi app.discovery.enabled=true, mọi RestClient tạo từ builder này gọi
   * Provider bằng Service ID (ví dụ http://book-service). Spring Cloud LoadBalancer tra Eureka để
   * chọn instance, nên mã không chứa IP hoặc cổng của Provider.
   */
  @Bean
  @LoadBalanced
  @ConditionalOnProperty(name = "app.discovery.enabled", havingValue = "true")
  static RestClient.Builder discoveryRestClientBuilder() {
    return RestClient.builder();
  }

  private RestClient client(String url) {
    var u = java.net.URI.create(url);
    if (!java.util.Set.of("http", "https").contains(u.getScheme())
        || u.getHost() == null
        || u.getUserInfo() != null
        || u.getQuery() != null
        || u.getFragment() != null)
      throw new IllegalArgumentException("Service URL phải là HTTP/HTTPS hợp lệ");
    var f = new SimpleClientHttpRequestFactory();
    f.setConnectTimeout(timeout);
    f.setReadTimeout(timeout);
    return builders
        .getIfAvailable(RestClient::builder)
        .clone()
        .baseUrl(url.replaceAll("/$", ""))
        .requestFactory(f)
        .defaultHeader("X-Internal-Key", key)
        .defaultHeader("ngrok-skip-browser-warning", "true")
        .build();
  }

  @Bean("bookServiceRestClient")
  RestClient book(@Value("${book.service.url}") String url) {
    return client(url);
  }

  @Bean("readerServiceRestClient")
  RestClient reader(@Value("${reader.service.url}") String url) {
    return client(url);
  }
}
