package com.hydrosync.device.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import com.hydrosync.device.model.Device;

public interface DeviceRepo extends JpaRepository<Device, Long> {
        Optional<Device> findByDeviceName(String deviceName);
}
