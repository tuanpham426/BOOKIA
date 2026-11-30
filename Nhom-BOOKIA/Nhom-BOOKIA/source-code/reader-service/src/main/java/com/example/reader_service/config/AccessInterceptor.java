package com.example.reader_service.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

@Component
public class AccessInterceptor implements HandlerInterceptor {
  private final boolean lab;
  private final String internalKey;
  private final JwtVerifier jwt;
  private final ObjectMapper mapper;

  public AccessInterceptor(
      @Value("${app.lab-mode:false}") boolean lab,
      @Value("${app.security.enabled:true}") boolean enabled,
      @Value("${app.security.internal-key:}") String internalKey,
      @Value("${app.security.jwt-secret:}") String secret,
      JwtVerifier jwt,
      ObjectMapper mapper) {
    if (internalKey.length() < 32)
      throw new IllegalStateException("INTERNAL_KEY phải có ít nhất 32 ký tự");
    if (!lab && (!enabled || secret.getBytes(StandardCharsets.UTF_8).length < 32))
      throw new IllegalStateException(
          "Chế độ bảo mật cần AUTH_ENABLED=true và JWT_SECRET >= 32 byte. Chỉ dùng profile lab cho"
              + " thực hành chưa ghép Auth.");
    this.lab = lab;
    this.internalKey = internalKey;
    this.jwt = jwt;
    this.mapper = mapper;
  }

  @Override
  public boolean preHandle(HttpServletRequest req, HttpServletResponse res, Object handler)
      throws Exception {
    String path = req.getRequestURI().replaceFirst("^/api/v1/", "/api/");
    if ("OPTIONS".equals(req.getMethod())) return true;
    if (path.startsWith("/internal/")) {
      String key = req.getHeader("X-Internal-Key");
      if (key != null
          && MessageDigest.isEqual(
              key.getBytes(StandardCharsets.UTF_8), internalKey.getBytes(StandardCharsets.UTF_8)))
        return true;
      return deny(res, 403, "Thiếu hoặc sai khóa liên service");
    }
    if (path.equals("/api/system/info")) return true;
    if (lab) return true;

    String h = req.getHeader("Authorization");
    if (h == null || !h.startsWith("Bearer ")) return deny(res, 401, "Chưa đăng nhập");
    var c = jwt.verify(h.substring(7));
    if (c.isEmpty()) return deny(res, 401, "Phiên đăng nhập không hợp lệ hoặc đã hết hạn");
    req.setAttribute("bookia.claims", c.get());

    if (c.get().staff()) return true;
    String prefix = "/api/readers/by-user/";
    if ("GET".equals(req.getMethod())
        && path.startsWith(prefix)
        && path.substring(prefix.length()).equals(c.get().subject())) return true;
    return deny(res, 403, "Không có quyền truy cập hồ sơ này");
  }

  private boolean deny(HttpServletResponse res, int status, String message) throws Exception {
    res.setStatus(status);
    res.setContentType("application/json;charset=UTF-8");
    mapper.writeValue(res.getWriter(), java.util.Map.of("status", status, "message", message));
    return false;
  }
}
