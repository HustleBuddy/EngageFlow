package com.cx.session.application.port.in;

import com.cx.session.application.command.JoinSessionCommand;
import com.cx.session.domain.EngagementSession;

public interface JoinEngagementSessionUseCase {
    EngagementSession joinSession(JoinSessionCommand command);
}
