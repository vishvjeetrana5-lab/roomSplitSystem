package roomSplit.service;

import roomSplit.dto.BalancesResponse;

public interface BalanceService {
    BalancesResponse getBalances(Long userId);
}