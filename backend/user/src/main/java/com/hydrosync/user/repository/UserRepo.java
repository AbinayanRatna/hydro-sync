package com.hydrosync.user.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.hydrosync.user.model.User;

import jakarta.persistence.LockModeType;

public interface UserRepo extends JpaRepository<User, Long> {
        boolean existsByEmail(String email);

       Optional<User> findByEmail(String email);

        Optional<User> findById(Long userId);

        @Lock(LockModeType.PESSIMISTIC_WRITE)
        @Query("select u from User u where u.id = :userId")
        User lockByUserId(@Param("userId") Long userId);
        
        List<User> findByEmailIn(List<String> emails);
}
