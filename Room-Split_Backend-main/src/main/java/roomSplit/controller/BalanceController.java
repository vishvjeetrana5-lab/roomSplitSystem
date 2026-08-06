package roomSplit.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import roomSplit.dto.BalancesResponse;
import roomSplit.service.BalanceService;

@RestController
@RequestMapping("/api/balances")
@RequiredArgsConstructor
public class BalanceController {

    private final BalanceService balanceService;

    @GetMapping
    public ResponseEntity<BalancesResponse> getBalances(@RequestParam(required = true) Long userId) {
        return ResponseEntity.ok(balanceService.getBalances(userId));
    }
}