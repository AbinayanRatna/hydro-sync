package com.hydrosync.user.controller;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.hydrosync.user.dto.CreateUserDTO;
import com.hydrosync.user.dto.LoginRequest;
import com.hydrosync.user.email.EmailQueue;
import com.hydrosync.user.model.User;
import com.hydrosync.user.service.UserService;
import com.hydrosync.user.util.JwtUtil;

import jakarta.validation.Valid;

@RestController
public class UserController {

    private final UserService userService;

    private final EmailQueue emailQueue;

    private final JwtUtil jwtUtil;

    private final PasswordEncoder passwordEncoder;

    UserController(UserService userService, EmailQueue emailQueue, PasswordEncoder passwordEncoder, JwtUtil jwtUtil) {
        this.userService = userService;
        this.emailQueue = emailQueue;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
    }

    @Value("${production_link}")
    private String productionLink;

    @GetMapping("/email/{email}")
    public ResponseEntity<?> getUserByEmail(@PathVariable String email) {
        Optional<User> user = userService.getUserByEmail(email);
        if (user.isEmpty() || user == null) {
            Map<String, String> response = new HashMap<>();
            response.put("message", "User not found with email");
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
        } else {
            return ResponseEntity.ok(user);
        }
    }

    @GetMapping("/id/{id}")
    public ResponseEntity<?> getUserById(@PathVariable String id) {
        Optional<User> user = userService.getUserById(id);
        if (user.isEmpty()) {
            Map<String, String> response = new HashMap<>();
            response.put("message", "User not found with id");
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
        } else {
            return ResponseEntity.ok(user);
        }
    }

    @PostMapping("/create")
    public ResponseEntity<?> createUser(@Valid @RequestBody CreateUserDTO user) {
        Optional<User> oldUser = userService.getUserByEmail(user.getEmail().toLowerCase());
        Map<String, String> responseUser = new HashMap<>();
        if (!(oldUser.isEmpty())) {
            responseUser.put("message", "user email already found");
            return ResponseEntity.badRequest().body(responseUser);
        } else {
            userService.createUser(user);
            responseUser.put("message", "user added successfully");
            return ResponseEntity.ok(responseUser);
        }
    }

    @PutMapping("/send-forgot-password/{email}")
    public ResponseEntity<?> sendForgotPasswordRequest(@PathVariable String email) {
        Optional<User> user = userService.getUserByEmail(email);
        if (user.isEmpty()) {
            Map<String, String> responseUser = new HashMap<>();
            responseUser.put("message", "user not found");
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(responseUser);
        }
        userService.sendForgotPasswordEmail(email, user.get().getResetPasswordTokenEncoded());
        Map<String, String> response = new HashMap<>();
        response.put("message", "Email sent to queue.");
        return ResponseEntity.ok().body(response);
    }

    @GetMapping("/verify-password-reset-token")
    public ResponseEntity<?> verifyResetPasswordToken(@RequestParam String token, @RequestParam String userEmail) {
        Optional<User> user = userService.getUserByEmail(userEmail);
        Map<String, String> responseUser = new HashMap<>();
        if (user.isEmpty()) {
            responseUser.put("message", "user not found");
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(responseUser);
        }
        Boolean isValidToken = userService.verifyResetPasswordToken(token, userEmail);
        if (isValidToken) {
            responseUser.put("message", "token validation successfull");
            return ResponseEntity.ok().body(responseUser);
        }
        responseUser.put("message", "token validation unsuccessfull");
        return ResponseEntity.badRequest().body(responseUser);

    }

    @PutMapping("/update-password/{email}")
    public ResponseEntity<?> updateUserPasswordBeforeLogin(@PathVariable String email, @RequestParam String newPassword,
            @RequestParam String token) {
        Optional<User> user = userService.getUserByEmail(email);
        Map<String, String> responseUser = new HashMap<>();
        if (user.isEmpty()) {
            responseUser.put("message", "user not found");
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(responseUser);
        }

        Boolean isPasswordUpdated = userService.updateUserPassword(email, newPassword, token);
        if (isPasswordUpdated) {
            responseUser.put("message", "password updated successfully");
            return ResponseEntity.ok().body(responseUser);
        }

        responseUser.put("message", "password update failed");
        return ResponseEntity.badRequest().body(responseUser);

    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest loginRequest) {
        Map<String, String> responseUser = new HashMap<>();
        Optional<User> user = userService.getUserByEmail(loginRequest.getEmail());
        if (user.isEmpty()) {
            responseUser.put("message", "user not registered");
            return ResponseEntity.badRequest().body(responseUser);
        }

        Boolean isUserLogedIn = userService.login(loginRequest);
        if (!isUserLogedIn) {
            responseUser.put("message", "invalid credentials");
            return ResponseEntity.badRequest().body(responseUser);
        }
        responseUser.put("message", "login successful");
        String token = jwtUtil.generateToken(loginRequest.getEmail());
        responseUser.put("token", token);
        return ResponseEntity.ok(responseUser);
    }

    @PutMapping("/add-device/{email}/{deviceId}")
    public ResponseEntity<?> addDevice(@PathVariable String email, @PathVariable String deviceId) {
        Optional<User> user = userService.getUserByEmail(email);
        if (user.isEmpty()) {
            Map<String, String> responseUser = new HashMap<>();
            responseUser.put("message", "user not found");
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(responseUser);
        }
        userService.addDevice(email, deviceId);
        Map<String, String> response = new HashMap<>();
        response.put("message", "Device added successfully");
        return ResponseEntity.ok(response);
    }

}
