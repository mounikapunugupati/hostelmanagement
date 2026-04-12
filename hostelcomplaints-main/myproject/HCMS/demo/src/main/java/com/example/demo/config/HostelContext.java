package com.example.demo.config;

public class HostelContext {
    private static final ThreadLocal<String> CONTEXT = new ThreadLocal<>();

    public static void setHostel(String hostel) {
        CONTEXT.set(hostel);
    }

    public static String getHostel() {
        return CONTEXT.get();
    }

    public static void clear() {
        CONTEXT.remove();
    }
}
