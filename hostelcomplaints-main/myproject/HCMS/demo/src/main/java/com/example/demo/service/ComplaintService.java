package com.example.demo.service;

import com.example.demo.model.Complaint;
import com.example.demo.repository.ComplaintRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class ComplaintService {

    private final ComplaintRepository repo;

    public ComplaintService(ComplaintRepository repo) {
        this.repo = repo;
    }

    /* =========================
       CREATE COMPLAINT
    ========================= */
    public Complaint create(Complaint c) {
        c.setCreatedAt(LocalDateTime.now());
        c.setStatus("open");
        return repo.save(c);
    }

    /* =========================
       FETCH
    ========================= */
    public List<Complaint> all() {
        return repo.findAll();
    }

    public List<Complaint> byStudent(String studentId) {
        return repo.findByStudentId(studentId);
    }

    /* =========================
       UPDATE STATUS (ADMIN)
    ========================= */
    public Complaint updateStatus(Long id, String status, String adminResponse) {

        Complaint c = repo.findById(id)
                .orElseThrow(() -> new RuntimeException("Complaint not found"));

        c.setStatus(status);

        // ✅ If admin typed response → use it
        if (adminResponse != null && !adminResponse.isBlank()) {
            c.setAdminResponse(adminResponse);
        }
        // ✅ Otherwise auto-generate response
        else {
            c.setAdminResponse(
                    generateAutoResponse(c.getCategory(), status)
            );
        }

        return repo.save(c);
    }

    /* =========================
       AUTO RESPONSE GENERATOR
    ========================= */
    private String generateAutoResponse(String category, String status) {

        category = category == null ? "" : category.toLowerCase();
        status = status == null ? "" : status.toLowerCase();

        switch (category) {

            case "wifi":
                return switch (status) {
                    case "open" -> "WiFi issue registered. Network team will inspect.";
                    case "in-progress" -> "Network team is working on the WiFi issue.";
                    case "resolved" ->
                            "WiFi issue resolved successfully. If the issue persists or is not fully resolved, please notify the administration again.";
                    default -> "WiFi issue noted.";
                };

            case "electricity":
                return switch (status) {
                    case "open" -> "Electricity issue registered. Electrician will be assigned.";
                    case "in-progress" -> "Electrician assigned. Issue under progress.";
                    case "resolved" ->
                            "Electricity issue resolved. If the issue persists or is not fully resolved, please notify the administration again.";
                    default -> "Electricity issue noted.";
                };

            case "water":
                return switch (status) {
                    case "open" -> "Water issue registered. Maintenance team informed.";
                    case "in-progress" -> "Water issue under maintenance.";
                    case "resolved" ->
                            "Water supply restored. If the issue persists or is not fully resolved, please notify the administration again.";
                    default -> "Water issue noted.";
                };

            case "maintenance":
                return switch (status) {
                    case "open" -> "Maintenance request registered.";
                    case "in-progress" -> "Maintenance team assigned.";
                    case "resolved" ->
                            "Maintenance work completed. If the issue persists or is not fully resolved, please notify the administration again.";
                    default -> "Maintenance issue noted.";
                };

            case "cleanliness":
                return switch (status) {
                    case "open" -> "Cleanliness complaint registered.";
                    case "in-progress" -> "Housekeeping scheduled.";
                    case "resolved" ->
                            "Cleaning completed successfully. If the issue persists or is not fully resolved, please notify the administration again.";
                    default -> "Cleanliness issue noted.";
                };

            case "washroom":
                return switch (status) {
                    case "open" -> "Washroom issue registered.";
                    case "in-progress" -> "Cleaning/repair in progress.";
                    case "resolved" ->
                            "Washroom issue resolved. If the issue persists or is not fully resolved, please notify the administration again.";
                    default -> "Washroom issue noted.";
                };

            case "food":
                return switch (status) {
                    case "open" -> "Food-related complaint registered.";
                    case "in-progress" -> "Mess management informed.";
                    case "resolved" ->
                            "Food issue addressed. If the issue persists or is not fully resolved, please notify the administration again.";
                    default -> "Food complaint noted.";
                };

            case "noise":
                return switch (status) {
                    case "open" -> "Noise complaint registered.";
                    case "in-progress" -> "Concern communicated to students.";
                    case "resolved" ->
                            "Noise issue resolved. If the issue persists or is not fully resolved, please notify the administration again.";
                    default -> "Noise issue noted.";
                };

            case "security":
                return switch (status) {
                    case "open" -> "Security issue registered.";
                    case "in-progress" -> "Security team alerted.";
                    case "resolved" ->
                            "Security issue resolved. If the issue persists or is not fully resolved, please notify the administration again.";
                    default -> "Security issue noted.";
                };

            case "room":
                return switch (status) {
                    case "open" -> "Room-related request registered.";
                    case "in-progress" -> "Room allocation under review.";
                    case "resolved" ->
                            "Room issue resolved. If the issue persists or is not fully resolved, please notify the administration again.";
                    default -> "Room issue noted.";
                };

            case "staff":
                return switch (status) {
                    case "open" -> "Staff-related complaint registered.";
                    case "in-progress" -> "Administration reviewing the issue.";
                    case "resolved" ->
                            "Issue resolved by administration. If the issue persists or is not fully resolved, please notify the administration again.";
                    default -> "Staff complaint noted.";
                };

            default:
                return switch (status) {
                    case "open" -> "Complaint registered. Action will be taken.";
                    case "in-progress" -> "Complaint is being reviewed.";
                    case "resolved" ->
                            "Complaint resolved. If the issue persists or is not fully resolved, please notify the administration again.";
                    default -> "Complaint noted.";
                };
        }
    }
}
