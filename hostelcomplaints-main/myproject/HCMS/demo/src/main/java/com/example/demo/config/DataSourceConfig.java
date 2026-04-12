package com.example.demo.config;

import jakarta.persistence.EntityManagerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.jdbc.DataSourceBuilder;
import org.springframework.context.annotation.*;
import org.springframework.orm.jpa.*;
import org.springframework.orm.jpa.vendor.HibernateJpaVendorAdapter;
import org.springframework.transaction.PlatformTransactionManager;

import javax.sql.DataSource;
import java.util.HashMap;
import java.util.Map;

@Configuration
public class DataSourceConfig {

    /* =========================
       BOYS DATASOURCE
    ========================= */
    @Bean(name = "boysDataSource")
    @ConfigurationProperties(prefix = "spring.datasource.boys")
    public DataSource boysDataSource() {
        return DataSourceBuilder.create().build();
    }

    /* =========================
       GIRLS DATASOURCE
    ========================= */
    @Bean(name = "girlsDataSource")
    @ConfigurationProperties(prefix = "spring.datasource.girls")
    public DataSource girlsDataSource() {
        return DataSourceBuilder.create().build();
    }

    /* =========================
       ROUTING DATASOURCE
    ========================= */
    @Primary
    @Bean
    public DataSource routingDataSource(
            @Qualifier("boysDataSource") DataSource boys,
            @Qualifier("girlsDataSource") DataSource girls) {

        Map<Object, Object> targetDataSources = new HashMap<>();
        targetDataSources.put("boys", boys);
        targetDataSources.put("girls", girls);

        HostelRoutingDataSource routing = new HostelRoutingDataSource();
        routing.setDefaultTargetDataSource(boys);
        routing.setTargetDataSources(targetDataSources);
        routing.afterPropertiesSet(); // 🔥 IMPORTANT

        return routing;
    }

    /* =========================
       ENTITY MANAGER
    ========================= */
    @Primary
    @Bean
    public LocalContainerEntityManagerFactoryBean entityManagerFactory(
            DataSource routingDataSource) {

        LocalContainerEntityManagerFactoryBean emf =
                new LocalContainerEntityManagerFactoryBean();

        emf.setDataSource(routingDataSource);
        emf.setPackagesToScan("com.example.demo.model");
        emf.setJpaVendorAdapter(new HibernateJpaVendorAdapter());

        // 🔥 THIS IS THE MISSING PART
        Map<String, Object> jpaProps = new HashMap<>();
        jpaProps.put("hibernate.dialect", "org.hibernate.dialect.MySQL8Dialect");
        jpaProps.put("hibernate.hbm2ddl.auto", "none");
        jpaProps.put("hibernate.show_sql", true);
        jpaProps.put("hibernate.format_sql", true);

        emf.setJpaPropertyMap(jpaProps);

        return emf;
    }


    /* =========================
       TRANSACTION MANAGER
    ========================= */
    @Primary
    @Bean
    public PlatformTransactionManager transactionManager(
            EntityManagerFactory emf) {

        return new JpaTransactionManager(emf);
    }
}
