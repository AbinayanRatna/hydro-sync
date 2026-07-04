package com.hydrosync.user.service;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.hydrosync.user.dto.CreateUserDTO;
import com.hydrosync.user.dto.EmailRequest;
import com.hydrosync.user.dto.LoginRequest;
import com.hydrosync.user.email.EmailQueue;
import com.hydrosync.user.model.User;
import com.hydrosync.user.repository.UserRepo;

@Service
public class UserService {

    private final JavaMailSender mailSender;

    private final UserRepo userRepo;

    private final EmailQueue emailQueue;

    private final PasswordEncoder passwordEncoder;

    @Value("${production_link}")
    private String productionLink;

    public UserService(JavaMailSender mailSender, UserRepo userRepo, EmailQueue emailQueue,
            PasswordEncoder passwordEncoder) {
        this.mailSender = mailSender;
        this.userRepo = userRepo;
        this.emailQueue = emailQueue;
        this.passwordEncoder = passwordEncoder;
    }

    @Value("${spring.mail.username}")
    private String fromAddress;

    public void sendEmail(String toEmail, String body, String subject) {

        SimpleMailMessage message = new SimpleMailMessage();

        message.setFrom(fromAddress);
        message.setTo(toEmail);
        message.setSubject(subject);
        // String token=passwordEncoder.encode(Instant.now().toString()+toEmail);
        message.setText(body);
        mailSender.send(message);
    }

    public List<User> getAllUsers() {
        List<User> users = userRepo.findAll();
        return users;
    }

    public Optional<User> getUserByEmail(String email) {
        return userRepo.findByEmail(email);
    }

    public Optional<User> getUserById(String id) {
        return userRepo.findById(Long.parseLong(id));
    }

    public void createUser(CreateUserDTO userdto) {
        User user = new User();
        user.setEmail(userdto.getEmail().toLowerCase());
        user.setFullName(userdto.getFullName());
        user.setPassword(passwordEncoder.encode(userdto.getPassword()));
        userRepo.save(user);
    }

    public void sendForgotPasswordEmail(String email, String token) {
        Optional<User> user = getUserByEmail(email);
        user.get().setIsPasswordResetRequested(true);
        String emailSubject = "Reset your Password";
        String tokenDecoded = Instant.now().toString() + email;
        String tokenEncoded = passwordEncoder.encode(tokenDecoded);
        String tokenReEncoded = passwordEncoder.encode(tokenEncoded);
        user.get().setResetPasswordTokenEncoded(tokenReEncoded);
        user.get().setResetPasswordTokenCreatedAt(Instant.now());
        user.get().setResetPasswordTokenExpiresAt(Instant.now().plusSeconds(1800)); // 30 minutes
        String emailBody = "Dear " + user.get().getFullName() + ",\n" + //
                "\n" + //
                "We received a request to reset your password. If you initiated this request, please click the link below to reset your password:\n"
                + //
                "\n" + //
                "Reset Password Link: " + productionLink + "/forgotPassword/reset?userEmail=" + email + "&resetToken="
                + tokenEncoded + "\n"
                + //
                "\n" + //
                "The link will expire in 30 minutes for security reasons.\n" + //
                "\n" + //
                "If you did not request a password reset, please disregard this email. Your password will remain unchanged.\n"
                + //
                "\n" + //
                "Best regards,\n" + //
                "Hydro Sync Team\n";
        EmailRequest emailRequest = new EmailRequest(email, emailSubject, emailBody);
        emailQueue.addToQueue(emailRequest);
        userRepo.save(user.get());
    }

    public boolean verifyResetPasswordToken(String token, String userEmail) {
        Optional<User> user = getUserByEmail(userEmail);
        if (user.get().getIsPasswordResetRequested()
                && user.get().getResetPasswordTokenExpiresAt().isAfter(Instant.now())
                && passwordEncoder.matches(token, user.get().getResetPasswordTokenEncoded())) {
            return true;
        }
        return false;
    }

    public Boolean updateUserPassword(String email, String newPassword, String token) {
        Optional<User> user = getUserByEmail(email);
        if (passwordEncoder.matches(token, user.get().getResetPasswordTokenEncoded())
                && user.get().getIsPasswordResetRequested() == true) {
            String encodedPassword = passwordEncoder.encode(newPassword);
            user.get().setPassword(encodedPassword);
            user.get().setIsPasswordResetRequested(false);
            userRepo.save(user.get());
            return true;
        }
        return false;

    }

    public String getEncodedPasswordForEmail(String email) {
        Optional<User> existingUser = userRepo.findByEmail(email.toLowerCase());
        return existingUser.get().getPassword();
    }

    public Boolean login(LoginRequest loginRequest) {
        Optional<User> user = getUserByEmail(loginRequest.getEmail());

        String encodedPassword = getEncodedPasswordForEmail(loginRequest.getEmail());
        if (!passwordEncoder.matches(loginRequest.getPassword(), encodedPassword)) {
            return false;
        }
        return true;
    }

    public void addDevice(String email, String deviceId) {
        Optional<User> userOpt = getUserByEmail(email);
        if (userOpt.isPresent()) {
            User user = userOpt.get();
            List<String> devices = user.getDeviceConnected();
            if (devices == null) {
                devices = new java.util.ArrayList<>();
            }
            if (!devices.contains(deviceId)) {
                devices.add(deviceId);
            }
            user.setDeviceConnected(devices);
            userRepo.save(user);
        }
    }

    public boolean connectDevice(String userId, String deviceId) {
        Optional<User> userOpt = getUserById(userId);
        if (userOpt.isPresent()) {
            User user = userOpt.get();
            List<String> devices = user.getDeviceConnected();
            if (devices == null) {
                devices = new java.util.ArrayList<>();
            }
            if (!devices.contains(deviceId)) {
                devices.add(deviceId);
            }
            user.setDeviceConnected(devices);
            userRepo.save(user);
            return true;
        }
        return false;
    }

    public boolean disconnectDevice(String userId, String deviceId) {
        Optional<User> userOpt = getUserById(userId);
        if (userOpt.isPresent()) {
            User user = userOpt.get();
            List<String> devices = user.getDeviceConnected();
            if (devices != null && devices.contains(deviceId)) {
                devices.remove(deviceId);
                user.setDeviceConnected(devices);
                userRepo.save(user);
            }
            return true;
        }
        return false;
    }

}
