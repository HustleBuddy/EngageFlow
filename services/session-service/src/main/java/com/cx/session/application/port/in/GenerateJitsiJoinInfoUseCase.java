package com.cx.session.application.port.in;

import com.cx.session.application.command.GenerateJitsiJoinInfoCommand;

/**
 * Use case defining how Jitsi join info credentials are requested and generated.
 */
public interface GenerateJitsiJoinInfoUseCase {
    
    /**
     * Executes the Jitsi join info token generation process.
     *
     * @param command The validated command containing session, tenant, and participant context.
     * @return Secure credentials required to join Jitsi Call.
     */
    JitsiJoinInfoResponse generateJoinInfo(GenerateJitsiJoinInfoCommand command);
}
