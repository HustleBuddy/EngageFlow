package com.cx.auth.domain.exception;

import com.cx.shared.kernel.exception.ResourceNotFoundException;
import java.util.UUID;

public class UserNotFoundException extends ResourceNotFoundException {
    public UserNotFoundException(String username) {
        super(String.format("User %s was not found", username));
    }

    public UserNotFoundException(UUID userId) {
        super("User", userId.toString());
    }
}
