package com.example.demo.controller;

import com.example.demo.dto.AuthRequestDto;
import com.example.demo.dto.AuthResponseDto;
import com.example.demo.dto.RegisterDto;
import com.example.demo.entity.SystemUser;
import com.example.demo.service.AuthService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin("*")
public class AuthController {

    @Autowired
    private AuthService authService;

    @PostMapping("/register")
    public SystemUser register(
            @RequestBody RegisterDto registerDto
    ) {

        return authService.register(registerDto);
    }

    @PostMapping("/login")
    public AuthResponseDto login(
            @RequestBody AuthRequestDto authRequestDto
    ) {

        return authService.login(authRequestDto);
    }
}