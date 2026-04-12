package com.example.demo.service;

import com.example.demo.dto.PasswordDTO;
import com.example.demo.model.User;
import com.example.demo.repository.UserRepository;
import jakarta.servlet.http.HttpSession;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

@Service
public class AuthService {

    private final UserRepository repo;

    public AuthService(UserRepository repo) {
        this.repo = repo;
    }

    /* ================= LOGIN ================= */
    public User login(String id, String password, String role, HttpSession session) {

        User user = repo.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // role check
        if (!user.getRole().equalsIgnoreCase(role)) {
            throw new RuntimeException("Invalid role");
        }

        // hash input password
        String hashedInput = sha256(password);

        // password check
        if (!user.getPassword().equals(hashedInput)) {
            throw new RuntimeException("Invalid credentials");
        }

        session.setAttribute("user", user);
        return user;
    }

    /* ================= CURRENT USER ================= */
    public User me(HttpSession session) {
        return (User) session.getAttribute("user");
    }

    /* ================= CHANGE PASSWORD ================= */
    public void changePassword(PasswordDTO dto) {

        User user = repo.findById(dto.getId())
                .orElseThrow(() -> new RuntimeException("User not found"));

        user.setPassword(sha256(dto.getNewPassword())); // 🔥 HASH HERE
        user.setPasswordChanged(true);

        repo.save(user);
    }

    /* ================= LOGOUT ================= */
    public void logout(HttpSession session) {
        session.invalidate();
    }

    /* ================= SHA-256 ================= */
    private String sha256(String input) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] hash = md.digest(input.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder();
            for (byte b : hash) {
                sb.append(String.format("%02x", b));
            }
            return sb.toString();
        } catch (Exception e) {
            throw new RuntimeException("Password hashing failed");
        }
    }
}
