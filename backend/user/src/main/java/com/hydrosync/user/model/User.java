package com.hydrosync.user.model;

import lombok.Getter;
import lombok.Setter;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

@Setter
@Getter
@Entity
@Table(name = "user_table")
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "full name is required")
    private String fullName;

    @NotBlank(message = "email is required")
    @Email
    private String email;

    @JsonIgnore
    @NotBlank(message = "password is required")
    private String password;

    private List<String> deviceConnected = new ArrayList<>();

    @JsonIgnore
    private Boolean isPasswordResetRequested = false;

    @JsonIgnore
    private String resetPasswordTokenEncoded = "none";

    @JsonIgnore
    private Instant resetPasswordTokenCreatedAt=Instant.now();

    @JsonIgnore
    private Instant resetPasswordTokenExpiresAt=Instant.now();

    public void setEmail(String email) {
        this.email = email != null ? email.toLowerCase() : null;
    }

    public String getEmail() {
        return email != null ? email.toLowerCase() : null;
    }

}
