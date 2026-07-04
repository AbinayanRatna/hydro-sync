package com.hydrosync.user.email;

import org.springframework.stereotype.Component;

import com.hydrosync.user.dto.EmailRequest;

import java.util.concurrent.BlockingQueue;
import java.util.concurrent.LinkedBlockingQueue;

@Component
public class EmailQueue {

    private BlockingQueue<EmailRequest> queue = new LinkedBlockingQueue<>();

    public void addToQueue(EmailRequest emailRequest) {
        queue.offer(emailRequest);
    }

    public EmailRequest takeFromQueue() throws InterruptedException {
        return queue.take();
    }
}