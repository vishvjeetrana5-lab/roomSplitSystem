package roomSplit.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import roomSplit.dto.BalanceDTO;
import roomSplit.dto.BalancesResponse;
import roomSplit.dto.SettlementMatrixDTO;
import roomSplit.entity.ExpenseSplit;
import roomSplit.entity.User;
import roomSplit.repository.ExpenseRepository;
import roomSplit.repository.ExpenseSplitRepository;
import roomSplit.repository.UserRepository;
import roomSplit.service.BalanceService;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class BalanceServiceImpl implements BalanceService {

    private final ExpenseRepository expenseRepository;
    private final ExpenseSplitRepository expenseSplitRepository;
    private final UserRepository userRepository;

    // Keep this in sync with AVATAR_COLORS on the Angular side
    private static final String[] AVATAR_COLORS = {
            "linear-gradient(135deg,#2563eb,#16a34a)",
            "linear-gradient(135deg,#16a34a,#eab308)",
            "linear-gradient(135deg,#eab308,#2563eb)",
            "linear-gradient(135deg,#2563eb,#7c3aed)",
            "linear-gradient(135deg,#16a34a,#2563eb)"
    };

    @Override
    public BalancesResponse getBalances(Long userId) {
        List<User> allUsers = userRepository.findAll();

        List<BalanceDTO> owe = buildOweList(userId);
        List<BalanceDTO> receive = buildReceiveList(userId);
        List<SettlementMatrixDTO> matrix = buildMatrix(allUsers, userId);

        return BalancesResponse.builder()
                .status(200)
                .message("success")
                .owe(owe)
                .receive(receive)
                .matrix(matrix)
                .build();
    }

    // "You Owe": my unpaid splits, grouped by who paid the expense
    private List<BalanceDTO> buildOweList(Long userId) {
        List<ExpenseSplit> mySplits = expenseSplitRepository.findByUserId(userId);

        Map<Long, Double> owedByUser = new HashMap<>();
        Map<Long, User> paidByUserRef = new HashMap<>();

        for (ExpenseSplit s : mySplits) {
            if ("unpaid".equalsIgnoreCase(s.getStatus())) {
                User paidBy = s.getExpense().getPaidBy();
                if (paidBy.getId().equals(userId)) continue; // I paid myself, skip
                owedByUser.merge(paidBy.getId(), s.getShareAmount(), Double::sum);
                paidByUserRef.putIfAbsent(paidBy.getId(), paidBy);
            }
        }

        List<BalanceDTO> result = new ArrayList<>();
        List<User> indexedUsers = userRepository.findAll();
        for (Map.Entry<Long, Double> entry : owedByUser.entrySet()) {
            User u = paidByUserRef.get(entry.getKey());
            result.add(toBalanceDTO(u, entry.getValue(), "owe", "pending", indexedUsers));
        }
        return result;
    }

    // "Owed to You": unpaid splits on expenses I paid for, excluding my own split
    private List<BalanceDTO> buildReceiveList(Long userId) {
        List<ExpenseSplit> splitsOnMyExpenses = expenseSplitRepository.findSplitsForExpensesPaidBy(userId);

        Map<Long, Double> owedToMe = new HashMap<>();
        Map<Long, User> owerRef = new HashMap<>();

        for (ExpenseSplit s : splitsOnMyExpenses) {
            if ("unpaid".equalsIgnoreCase(s.getStatus())) {
                User ower = s.getUser();
                owedToMe.merge(ower.getId(), s.getShareAmount(), Double::sum);
                owerRef.putIfAbsent(ower.getId(), ower);
            }
        }

        List<BalanceDTO> result = new ArrayList<>();
        List<User> indexedUsers = userRepository.findAll();
        for (Map.Entry<Long, Double> entry : owedToMe.entrySet()) {
            User u = owerRef.get(entry.getKey());
            result.add(toBalanceDTO(u, entry.getValue(), "receive", "pending", indexedUsers));
        }
        return result;
    }

    // Full settlement matrix across all members
    private List<SettlementMatrixDTO> buildMatrix(List<User> allUsers, Long currentUserId) {
        List<SettlementMatrixDTO> matrix = new ArrayList<>();
        for (int i = 0; i < allUsers.size(); i++) {
            User u = allUsers.get(i);
            double paid = expenseRepository.sumAmountByPaidBy(u.getId());
            double share = expenseSplitRepository.sumShareAmountByUserId(u.getId());
            matrix.add(SettlementMatrixDTO.builder()
                    .userId(u.getId())
                    .name(u.getName())
                    .initials(initialsOf(u.getName()))
                    .color(AVATAR_COLORS[i % AVATAR_COLORS.length])
                    .paid(paid)
                    .share(share)
                    .net(paid - share)
                    .isYou(u.getId().equals(currentUserId))
                    .build());
        }
        return matrix;
    }

    private BalanceDTO toBalanceDTO(User u, Double amount, String direction, String status, List<User> indexedUsers) {
        int idx = indexedUsers.indexOf(u);
        String color = AVATAR_COLORS[(idx < 0 ? 0 : idx) % AVATAR_COLORS.length];
        return BalanceDTO.builder()
                .userId(u.getId())
                .userName(u.getName())
                .userInitials(initialsOf(u.getName()))
                .userColor(color)
                .amount(amount)
                .direction(direction)
                .status(status)
                .build();
    }

    private String initialsOf(String name) {
        if (name == null || name.isBlank()) return "U";
        String[] parts = name.trim().split("\\s+");
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < Math.min(2, parts.length); i++) {
            sb.append(Character.toUpperCase(parts[i].charAt(0)));
        }
        return sb.toString();
    }
}