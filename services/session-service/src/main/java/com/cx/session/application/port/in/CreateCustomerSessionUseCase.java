package com.cx.session.application.port.in;

import com.cx.session.application.command.CreateCustomerSessionCommand;
import com.cx.session.domain.EngagementSession;

public interface CreateCustomerSessionUseCase {
    EngagementSession createSession(CreateCustomerSessionCommand command);
}
