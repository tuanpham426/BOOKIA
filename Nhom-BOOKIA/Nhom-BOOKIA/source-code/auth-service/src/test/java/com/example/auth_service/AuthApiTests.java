package com.example.auth_service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.example.auth_service.model.Role;
import com.example.auth_service.repository.AccountRepository;
import com.example.auth_service.service.AuthService;
import com.jayway.jsonpath.JsonPath;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
class AuthApiTests {
  @Autowired MockMvc mvc;
  @Autowired AccountRepository repo;
  @Autowired AuthService service;

  private static String unique() {
    return "u" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
  }

  private static String credentials(String user, String password) {
    return "{\"username\":\"" + user + "\",\"password\":\"" + password + "\"}";
  }

  private static String registration(String user, String password) {
    return "{\"username\":\""
        + user
        + "\",\"password\":\""
        + password
        + "\",\"fullName\":\"Người Dùng Thử\"}";
  }

  private void register(String user, String password) throws Exception {
    mvc.perform(
            post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(registration(user, password)))
        .andExpect(status().isCreated());
  }

  private String login(String user, String password) throws Exception {
    String body =
        mvc.perform(
                post("/api/auth/login")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(credentials(user, password)))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString();
    return JsonPath.read(body, "$.accessToken");
  }

  @Test
  void registerStoresBcryptHashAndForcesClientRole() throws Exception {
    String user = unique();
    mvc.perform(
            post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    "{\"username\":\""
                        + user
                        + "\",\"password\":\"Secret@123\",\"fullName\":\"Thử\",\"role\":\"ADMIN\"}"))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.role").value("CLIENT"));
    var saved = repo.findByUsername(user).orElseThrow();
    assertThat(saved.getPasswordHash()).startsWith("$2").isNotEqualTo("Secret@123");
    assertThat(saved.getRole()).isEqualTo(Role.CLIENT);
  }

  @Test
  void duplicateUsernameReturns409AndWeakPasswordReturns400() throws Exception {
    String user = unique();
    register(user, "Secret@123");
    mvc.perform(
            post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(registration(user, "Secret@123")))
        .andExpect(status().isConflict());
    mvc.perform(
            post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(registration(unique(), "123")))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.validationErrors.password").exists());
  }

  @Test
  void loginReturnsJwtAndBadCredentialsReturn401() throws Exception {
    String user = unique();
    register(user, "Secret@123");
    assertThat(login(user, "Secret@123")).isNotBlank();
    mvc.perform(
            post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(credentials(user, "Wrong@12345")))
        .andExpect(status().isUnauthorized());
    mvc.perform(
            post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(credentials(unique(), "Secret@123")))
        .andExpect(status().isUnauthorized());
  }

  @Test
  void meRequiresValidToken() throws Exception {
    String user = unique();
    register(user, "Secret@123");
    String token = login(user, "Secret@123");
    mvc.perform(get("/api/auth/me")).andExpect(status().isUnauthorized());
    mvc.perform(get("/api/auth/me").header("Authorization", "Bearer abc.def.ghi"))
        .andExpect(status().isUnauthorized());
    mvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + token))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.username").value(user));
  }

  @Test
  void onlyAdminCanCreateLibrarianAccounts() throws Exception {
    String client = unique();
    register(client, "Secret@123");
    String clientToken = login(client, "Secret@123");
    String admin = unique();
    service.createAccount(admin, "Admin@12345", "Quản trị", Role.ADMIN);
    String adminToken = login(admin, "Admin@12345");
    String body =
        "{\"username\":\""
            + unique()
            + "\",\"password\":\"Library@123\",\"fullName\":\"Thủ thư\",\"role\":\"LIBRARIAN\"}";

    mvc.perform(post("/api/auth/accounts").contentType(MediaType.APPLICATION_JSON).content(body))
        .andExpect(status().isUnauthorized());
    mvc.perform(
            post("/api/auth/accounts")
                .header("Authorization", "Bearer " + clientToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(body))
        .andExpect(status().isForbidden());
    mvc.perform(
            post("/api/auth/accounts")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(body))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.role").value("LIBRARIAN"));
  }

  @Test
  void wrongContentTypeReturns415() throws Exception {
    mvc.perform(post("/api/auth/login").contentType(MediaType.TEXT_PLAIN).content("x"))
        .andExpect(status().isUnsupportedMediaType());
  }
}
