package com.example.demo.config;

import org.springframework.jdbc.datasource.lookup.AbstractRoutingDataSource;

public class HostelRoutingDataSource extends AbstractRoutingDataSource {
    @Override
    protected Object determineCurrentLookupKey() {
        String hostel = HostelContext.getHostel();
        System.out.println("🔥 CURRENT HOSTEL = " + hostel);
        return hostel;
    }

}
