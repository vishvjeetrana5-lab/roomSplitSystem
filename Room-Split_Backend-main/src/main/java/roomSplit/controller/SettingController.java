package roomSplit.controller;


import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import roomSplit.dto.Response;
import roomSplit.service.SettingService;


@RestController
@RequestMapping("/api/Setting")
@RequiredArgsConstructor
public class SettingController {

    private final SettingService settingService;

    @GetMapping("/profile")
    public ResponseEntity<?> getProfile(Authentication authentication) {

        return ResponseEntity.ok(settingService.getCurrentLoggedInUser(authentication.getName()));
    }

    @GetMapping("/allUsers")
    public ResponseEntity<Response> getAllUser(Authentication authentication) {
        return ResponseEntity.ok(settingService.getAllUsers(authentication.getName()));
    }

}
