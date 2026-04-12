package com.example.demo.controller;

import com.example.demo.dto.TranslateRequest;
import com.example.demo.service.TranslateService;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
public class TranslateController {

    private final TranslateService service;

    public TranslateController(TranslateService service) {
        this.service = service;
    }

    @PostMapping("/translate")
    public Map<String,String> translate(@RequestBody TranslateRequest req) {
        String translated = service.translate(req.getText(), req.getTargetLang());
        return Map.of("translatedText", translated);
    }
}
