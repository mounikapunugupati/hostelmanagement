package com.example.demo.controller;

import com.example.demo.dto.PasswordDTO;
import com.example.demo.model.User;
import com.example.demo.service.AuthService;
import jakarta.servlet.http.HttpSession;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
public class AuthController {

    private final AuthService service;

    public AuthController(AuthService service) {
        this.service = service;
    }

    @PostMapping("/login")
    public User login(@RequestBody Map<String,String> req, HttpSession session) {
        return service.login(
                req.get("id"),
                req.get("password"),
                req.get("role"),
                session
        );
    }

    @GetMapping("/me")
    public User me(HttpSession session) {
        return service.me(session);
    }

    @PutMapping("/change-password")
    public void changePassword(@RequestBody PasswordDTO dto) {
        service.changePassword(dto);
    }

    @PostMapping("/logout")
    public void logout(HttpSession session) {
        service.logout(session);
    }
}
