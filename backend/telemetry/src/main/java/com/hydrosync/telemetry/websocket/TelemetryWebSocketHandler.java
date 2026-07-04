package com.hydrosync.telemetry.websocket;

import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.io.IOException;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArraySet;

@Component
public class TelemetryWebSocketHandler extends TextWebSocketHandler {

    private final Map<String, Set<WebSocketSession>> deviceSessions = new ConcurrentHashMap<>();

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        String path = session.getUri().getPath();
        String deviceId = path.substring(path.lastIndexOf('/') + 1);
        if (deviceId != null && !deviceId.isEmpty()) {
            deviceSessions.computeIfAbsent(deviceId, k -> new CopyOnWriteArraySet<>()).add(session);
            session.getAttributes().put("deviceId", deviceId);
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) throws Exception {
        String deviceId = (String) session.getAttributes().get("deviceId");
        if (deviceId != null) {
            Set<WebSocketSession> sessions = deviceSessions.get(deviceId);
            if (sessions != null) {
                sessions.remove(session);
                if (sessions.isEmpty()) {
                    deviceSessions.remove(deviceId);
                }
            }
        }
    }

    public void broadcastTelemetry(String deviceId, String telemetryJson) {
        Set<WebSocketSession> sessions = deviceSessions.get(deviceId);
        if (sessions != null) {
            for (WebSocketSession session : sessions) {
                if (session.isOpen()) {
                    try {
                        session.sendMessage(new TextMessage(telemetryJson));
                    } catch (IOException e) {
                        // ignore or log
                    }
                }
            }
        }
    }
}
