package com.example.demo.controller;

import com.example.demo.dto.ComplaintRequestDTO;
import com.example.demo.model.Complaint;
import com.example.demo.model.User;
import com.example.demo.service.ComplaintService;
import jakarta.servlet.http.HttpSession;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/complaints")
public class ComplaintController {

    private final ComplaintService service;

    public ComplaintController(ComplaintService service) {
        this.service = service;
    }

    @PostMapping
    public void create(@RequestBody ComplaintRequestDTO dto, HttpSession session) {
        User u = (User) session.getAttribute("user");

        Complaint c = new Complaint();
        c.setTitle(dto.getTitle());
        c.setDescription(dto.getDescription());
        c.setCategory(dto.getCategory());
        c.setStudentId(u.getId());
        c.setStudentName(u.getName());

        service.create(c);
    }

    @GetMapping
    public List<Complaint> all() {
        return service.all();
    }

    @GetMapping("/student/{id}")
    public List<Complaint> byStudent(@PathVariable String id) {
        return service.byStudent(id);
    }

    @PutMapping("/{id}/status")
    public void updateStatus(
            @PathVariable Long id,
            @RequestBody Map<String,String> body
    ) {
        service.updateStatus(id, body.get("status"), body.get("adminResponse"));
    }
}
