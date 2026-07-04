package com.hydrosync.user.email;

import org.springframework.stereotype.Component;

import com.hydrosync.user.dto.EmailRequest;
import com.hydrosync.user.service.UserService;

import jakarta.annotation.PostConstruct;

@Component
public class EmailWorker {

    private final EmailQueue emailQueue;

    private final UserService userService;

    EmailWorker(EmailQueue emailQueue, UserService userService) {
        this.emailQueue = emailQueue;
        this.userService = userService;
    }

    @PostConstruct
    public void startWorker() {
        Thread thread = new Thread(() -> {
            while (true) {
                try {
                    EmailRequest request = emailQueue.takeFromQueue();
                    userService.sendEmail(
                            request.getToEmail(),
                            request.getBody(),
                            request.getSubject());
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                    System.out.println("Worker thread interrupted");
                } catch (Exception ex) {
                    ex.printStackTrace();
                }
            }
        });
        thread.setDaemon(true);
        thread.start();
    }
}
