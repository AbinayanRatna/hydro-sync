package com.hydrosync.device.service;

import java.util.Optional;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.hydrosync.device.dto.DeviceCreateCreds;
import com.hydrosync.device.feign.UserInterface;
import com.hydrosync.device.model.Device;
import com.hydrosync.device.repository.DeviceRepo;

@Service
public class DeviceService {

    private final DeviceRepo deviceRepo;

    private final UserInterface userInterface;

    private final PasswordEncoder passwordEncoder;

    public DeviceService(DeviceRepo deviceRepo, UserInterface userInterface, PasswordEncoder passwordEncoder) {
        this.deviceRepo = deviceRepo;
        this.userInterface = userInterface;
        this.passwordEncoder = passwordEncoder;
    }

    public Optional<Device> getDeviceByDeviceName(String deviceName) {
        return deviceRepo.findByDeviceName(deviceName);
    }

    public void createDevice(DeviceCreateCreds deviceCreds) {
        Device device = new Device();
        device.setDeviceName(deviceCreds.getUserName());
        device.setDevicePassword(passwordEncoder.encode(deviceCreds.getPassword()));
        deviceRepo.save(device);
    }

    public boolean deleteDevice(Device device) {
        if (device.getUserId() != null) {
            return false; // Device is connected to a user, cannot delete
        }
        deviceRepo.delete(device);
        return true; // Device deleted successfully
    }

    public boolean connectDeviceToUser(Device device, String userId) {
        boolean isDeviceAddedToUser = userInterface.connectDeviceToUser(userId, device.getDeviceName());
        if (isDeviceAddedToUser) {
            device.setUserId(Long.parseLong(userId));
            deviceRepo.save(device);
            return true;
        }
        return false;
    }

    public boolean disconnectDeviceFromUser(Device device, String userId) {
        boolean isDeviceRemovedFromUser = userInterface.disconnectDeviceFromUser(userId, device.getDeviceName());
        if (isDeviceRemovedFromUser) {
            device.setUserId(null);
            deviceRepo.save(device);
            return true;
        }
        return false;
    }

    public boolean checkDevicePassword(Device device, String password) {
        return passwordEncoder.matches(password, device.getDevicePassword());
    }

}
