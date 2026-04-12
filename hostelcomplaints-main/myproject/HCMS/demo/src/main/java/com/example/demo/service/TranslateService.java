package com.example.demo.service;

import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Map;

@Service
public class TranslateService {

    public String translate(String text, String targetLang) {

        try {
            RestTemplate restTemplate = new RestTemplate();

            String encodedText =
                    URLEncoder.encode(text.trim(), StandardCharsets.UTF_8);

            String url =
                    "https://api.mymemory.translated.net/get" +
                            "?q=" + encodedText +
                            "&langpair=en|" + targetLang;

            Map response = restTemplate.getForObject(url, Map.class);

            Map data = (Map) response.get("responseData");
            return data.get("translatedText").toString();

        } catch (Exception e) {
            throw new RuntimeException("Translation failed", e);
        }
    }
}
