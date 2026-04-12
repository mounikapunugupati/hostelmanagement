package com.example.demo.config;

import jakarta.servlet.*;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.stereotype.Component;
import java.io.IOException;

@Component
public class HostelFilter implements Filter {

    @Override
    public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
            throws IOException, ServletException {

        HttpServletRequest req = (HttpServletRequest) request;
        String hostel = req.getHeader("X-Hostel");

        if (hostel != null) {
            // 🔥 NORMALIZE HERE
            HostelContext.setHostel(hostel.toLowerCase());
        }

        try {
            chain.doFilter(request, response);
        } finally {
            HostelContext.clear();
        }
    }
}
