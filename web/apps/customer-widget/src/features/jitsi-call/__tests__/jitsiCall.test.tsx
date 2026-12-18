import { render, screen, fireEvent, renderHook, act } from '@testing-library/react';
import { useCallStore } from '../state/call.store';
import { useConnectionMonitor } from '../hooks/useConnectionMonitor';
import { useJitsiCall } from '../hooks/useJitsiCall';
import { CallControls } from '../components/CallControls';
import { ConnectionStatusBar } from '../components/ConnectionStatusBar';
import { JitsiCallView } from '../components/JitsiCallView';
import { useSessionStore } from '@/features/session-start/state/session.store';
import type { JitsiJoinInfo } from 'jitsi-adapter';
import { describe, it, expect, beforeEach, vi } from 'vitest';

// Mock the JitsiMeetAdapter
const mockOnEvent = vi.fn();
const mockDispose = vi.fn();
const mockInitialize = vi.fn();
const mockToggleAudio = vi.fn();
const mockToggleVideo = vi.fn();
const mockHangup = vi.fn();
const mockGetParticipantCount = vi.fn().mockReturnValue(2);

vi.mock('jitsi-adapter', () => {
  return {
    JitsiMeetAdapter: vi.fn().mockImplementation(() => {
      return {
        onEvent: mockOnEvent,
        dispose: mockDispose,
        initialize: mockInitialize,
        toggleAudio: mockToggleAudio,
        toggleVideo: mockToggleVideo,
        hangup: mockHangup,
        getParticipantCount: mockGetParticipantCount,
      };
    }),
  };
});

describe('Jitsi Call Feature', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useCallStore.getState().reset();
    useSessionStore.getState().reset();
  });

  describe('useCallStore', () => {
    it('should initialize with default values', () => {
      const state = useCallStore.getState();
      expect(state.connectionStatus).toBe('CONNECTING');
      expect(state.audioMuted).toBe(false);
      expect(state.videoMuted).toBe(false);
      expect(state.participantCount).toBe(0);
      expect(state.callStartedAt).toBeNull();
      expect(state.callEndedAt).toBeNull();
    });

    it('should set connection status', () => {
      useCallStore.getState().setConnectionStatus('DEGRADED');
      expect(useCallStore.getState().connectionStatus).toBe('DEGRADED');
    });

    it('should handle startCall and endCall', () => {
      useCallStore.getState().startCall();
      let state = useCallStore.getState();
      expect(state.connectionStatus).toBe('CONNECTED');
      expect(state.callStartedAt).not.toBeNull();

      useCallStore.getState().endCall();
      state = useCallStore.getState();
      expect(state.connectionStatus).toBe('DISCONNECTED');
      expect(state.callEndedAt).not.toBeNull();
    });
  });

  describe('useConnectionMonitor Hook', () => {
    it('should set status to DISCONNECTED on window offline event', () => {
      renderHook(() => useConnectionMonitor());

      // Trigger offline event
      fireEvent(window, new Event('offline'));
      expect(useCallStore.getState().connectionStatus).toBe('DISCONNECTED');
    });

    it('should set status to RECONNECTING on online event if previously DISCONNECTED', () => {
      useCallStore.getState().setConnectionStatus('DISCONNECTED');
      renderHook(() => useConnectionMonitor());

      // Trigger online event
      fireEvent(window, new Event('online'));
      expect(useCallStore.getState().connectionStatus).toBe('RECONNECTING');
    });
  });

  describe('useJitsiCall Hook', () => {
    const mockJoinInfo: JitsiJoinInfo = {
      domain: 'meet.jit.si',
      roomName: 'test-room',
      jwt: 'mock-jwt',
      displayName: 'Customer User',
      participantRole: 'CUSTOMER',
    };

    it('should initialize and dispose the Jitsi adapter', () => {
      const mockUnsubscribe = vi.fn();
      mockOnEvent.mockReturnValueOnce(mockUnsubscribe);

      const { unmount } = renderHook(() => useJitsiCall(mockJoinInfo));

      expect(mockInitialize).toHaveBeenCalledWith(
        'engageflow-jitsi-container',
        mockJoinInfo,
        { startWithVideoMuted: true, toolbarButtons: [], showToolbar: false }
      );
      expect(mockOnEvent).toHaveBeenCalled();

      unmount();

      expect(mockUnsubscribe).toHaveBeenCalled();
      expect(mockDispose).toHaveBeenCalled();
    });

    it('should handle events from adapter', () => {
      let eventCallback: (event: any) => void = () => {};
      mockOnEvent.mockImplementation((handler) => {
        eventCallback = handler;
        return vi.fn();
      });

      renderHook(() => useJitsiCall(mockJoinInfo));

      // Simulate VIDEO_CONFERENCE_JOINED
      act(() => {
        eventCallback({ type: 'VIDEO_CONFERENCE_JOINED' });
      });
      expect(useCallStore.getState().connectionStatus).toBe('CONNECTED');
      expect(useCallStore.getState().callStartedAt).not.toBeNull();

      // Simulate AUDIO_MUTE_CHANGED
      act(() => {
        eventCallback({ type: 'AUDIO_MUTE_CHANGED', muted: true });
      });
      expect(useCallStore.getState().audioMuted).toBe(true);

      // Simulate PARTICIPANT_JOINED
      act(() => {
        eventCallback({ type: 'PARTICIPANT_JOINED' });
      });
      expect(useCallStore.getState().participantCount).toBe(2);

      // Simulate VIDEO_CONFERENCE_LEFT
      act(() => {
        eventCallback({ type: 'VIDEO_CONFERENCE_LEFT' });
      });
      expect(useCallStore.getState().connectionStatus).toBe('DISCONNECTED');
      expect(useSessionStore.getState().flowState).toBe('POST_CALL');
    });

    it('should expose toggle and hangup methods', () => {
      const { result } = renderHook(() => useJitsiCall(mockJoinInfo));

      result.current.toggleAudio();
      expect(mockToggleAudio).toHaveBeenCalled();

      result.current.toggleVideo();
      expect(mockToggleVideo).toHaveBeenCalled();

      result.current.hangup();
      expect(mockHangup).toHaveBeenCalled();
    });
  });

  describe('CallControls Component', () => {
    it('should render and handle button clicks', () => {
      const onToggleAudio = vi.fn();
      const onToggleVideo = vi.fn();
      const onHangup = vi.fn();

      render(
        <CallControls
          onToggleAudio={onToggleAudio}
          onToggleVideo={onToggleVideo}
          onHangup={onHangup}
        />
      );

      const muteBtn = screen.getByLabelText(/Mute microphone/i);
      const camBtn = screen.getByLabelText(/Turn off camera/i);
      const endBtn = screen.getByLabelText(/End call/i);

      fireEvent.click(muteBtn);
      expect(onToggleAudio).toHaveBeenCalled();

      fireEvent.click(camBtn);
      expect(onToggleVideo).toHaveBeenCalled();

      fireEvent.click(endBtn);
      expect(onHangup).toHaveBeenCalled();
    });
  });

  describe('ConnectionStatusBar Component', () => {
    it('should render status text based on status state', () => {
      const { rerender } = render(<ConnectionStatusBar status="CONNECTING" />);
      expect(screen.getByText(/connecting\.\.\./i)).toBeInTheDocument();

      rerender(<ConnectionStatusBar status="DEGRADED" />);
      expect(screen.getByText(/poor connection/i)).toBeInTheDocument();

      rerender(<ConnectionStatusBar status="RECONNECTING" />);
      expect(screen.getByText(/reconnecting\.\.\./i)).toBeInTheDocument();
    });
  });

  describe('JitsiCallView Component', () => {
    const mockJoinInfo: JitsiJoinInfo = {
      domain: 'meet.jit.si',
      roomName: 'test-room',
      jwt: 'mock-jwt',
      displayName: 'Customer User',
      participantRole: 'CUSTOMER',
    };

    it('should render iframe container and controls bar', () => {
      render(<JitsiCallView joinInfo={mockJoinInfo} />);

      // The container element should be present
      expect(document.getElementById('engageflow-jitsi-container')).toBeInTheDocument();
      // Should show call controls
      expect(screen.getByRole('toolbar', { name: /Call controls/i })).toBeInTheDocument();
    });
  });
});
