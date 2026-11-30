package com.example.borrow_service.config;

import com.example.borrow_service.exception.ApiException;
import com.example.borrow_service.service.RemoteServices;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class BorrowAccess {
  private final boolean lab;
  private final HttpServletRequest request;
  private final RemoteServices remote;

  public BorrowAccess(
      @Value("${app.lab-mode:false}") boolean lab,
      HttpServletRequest request,
      RemoteServices remote) {
    this.lab = lab;
    this.request = request;
    this.remote = remote;
  }

  private JwtVerifier.Claims claims() {
    var c = (JwtVerifier.Claims) request.getAttribute("bookia.claims");
    if (c == null) throw new ApiException(401, "Chưa đăng nhập");
    return c;
  }

  /** Định danh người thao tác (JWT subject) để ghi nhận ai đã xác nhận thanh toán. */
  public String actor() {
    return lab ? "lab" : claims().subject();
  }

  public void staff() {
    if (!lab && !claims().staff())
      throw new ApiException(403, "Cần quyền thủ thư hoặc quản trị viên");
  }

  public void reader(Long id) {
    if (lab) return;
    var c = claims();
    if (c.staff()) return;
    var r = remote.profile(id);
    if (r.userId() == null || !r.userId().equals(c.subject()))
      throw new ApiException(403, "Không được truy cập phiếu của độc giả khác");
  }
}
