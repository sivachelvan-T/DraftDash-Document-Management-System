package com.example.demo.dto;

import com.example.demo.entity.SystemUser;

public class AuthResponseDto {

    private String token;

    private SystemUser user;

    public AuthResponseDto() {
    }

    public AuthResponseDto(String token) {
        this.token = token;
    }

    public AuthResponseDto(String token, SystemUser user) {
        this.token = token;
        this.user = user;
    }

    public String getToken() {
        return token;
    }

    public void setToken(String token) {
        this.token = token;
    }

    public SystemUser getUser() {
        return user;
    }

    public void setUser(SystemUser user) {
        this.user = user;
    }
}