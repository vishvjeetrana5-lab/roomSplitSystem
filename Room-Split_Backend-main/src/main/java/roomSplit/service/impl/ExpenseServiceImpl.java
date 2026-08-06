package roomSplit.service.impl;

import roomSplit.dto.*;
import roomSplit.entity.Expense;
import roomSplit.entity.ExpenseSplit;
import roomSplit.entity.User;
import roomSplit.exceptions.NameValueRequiredException;
import roomSplit.exceptions.NotFoundException;
import roomSplit.repository.ExpenseRepository;
import roomSplit.repository.UserRepository;
import roomSplit.service.ExpenseService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import static java.lang.Math.round;

@Service
@RequiredArgsConstructor
@Slf4j
public class ExpenseServiceImpl implements ExpenseService {

    private static final String STATUS_PAID = "PAID";
    private static final String STATUS_UNPAID = "UNPAID";
    private static final double ROUNDING_TOLERANCE = 0.5; // paise-level tolerance

    private final ExpenseRepository expenseRepository;
    private final UserRepository userRepository;

    @Override
    public Response addExpense(AddExpenseRequest request) {

        User paidByUser = userRepository.findById(request.getPaidBy())
                .orElseThrow(() -> new NotFoundException("paidBy user not found with id: " + request.getPaidBy()));

        List<User> allUsers = userRepository.findAll();
        if (allUsers.isEmpty()) {
            throw new NameValueRequiredException("No users available to split the expense among");
        }

        Expense expense = Expense.builder()
                .amount(request.getAmount())
                .description(request.getDescription())
                .category(request.getCategory())
                .paidBy(paidByUser)
                .date(request.getDate())
                .splitMethod(request.getSplitMethod())
                .build();

        List<ExpenseSplit> splits = buildSplits(request, expense, paidByUser, allUsers);
        expense.setSplits(splits);

        Expense saved = expenseRepository.save(expense);

        return Response.builder()
                .status(200)
                .message("Expense added successfully")
                .expense(toDTO(saved))
                .build();
    }

    @Override
    public Response getAllExpenses(long userId) {
        List<Expense> expenses = expenseRepository.findAllOrderByDateDesc(userId);
        List<ExpenseDTO> dtos = expenses.stream().map(this::toDTO).collect(Collectors.toList());

        return Response.builder()
                .status(200)
                .message("success")
                .expenses(dtos)
                .build();
    }

    // ── SPLIT BUILDERS ──────────────────────────────────────────────────────

    private List<ExpenseSplit> buildSplits(AddExpenseRequest request, Expense expense, User paidByUser, List<User> allUsers) {
        String method = request.getSplitMethod() == null ? "" : request.getSplitMethod().trim().toLowerCase();

        switch (method) {
            case "equal":
                return buildEqualSplits(request, expense, paidByUser, allUsers);
            case "custom":
                return buildCustomSplits(request, expense, paidByUser, allUsers, false);
            case "percentage":
                return buildCustomSplits(request, expense, paidByUser, allUsers, true);
            default:
                throw new NameValueRequiredException("Invalid splitMethod. Must be 'equal', 'custom' or 'percentage'");
        }
    }

    private List<ExpenseSplit> buildEqualSplits(AddExpenseRequest request, Expense expense, User paidByUser, List<User> allUsers) {
        int memberCount = allUsers.size();
        double rawShare = request.getAmount() / memberCount;
        double share = roundToTwoDecimals(rawShare);

        List<ExpenseSplit> splits = new ArrayList<>();
        double allocated = 0.0;

        for (int i = 0; i < allUsers.size(); i++) {
            User user = allUsers.get(i);

            // Give any rounding remainder to the last member so the total matches exactly
            double shareAmount = (i == allUsers.size() - 1)
                    ? roundToTwoDecimals(request.getAmount() - allocated)
                    : share;
            allocated += shareAmount;

            splits.add(ExpenseSplit.builder()
                    .expense(expense)
                    .user(user)
                    .shareAmount(shareAmount)
                    .status(user.getId().equals(paidByUser.getId()) ? STATUS_PAID : STATUS_UNPAID)
                    .build());
        }
        return splits;
    }

    private List<ExpenseSplit> buildCustomSplits(AddExpenseRequest request, Expense expense, User paidByUser,
                                                   List<User> allUsers, boolean isPercentage) {

        if (request.getCustomSplits() == null || request.getCustomSplits().isEmpty()) {
            throw new NameValueRequiredException("customSplits is required for '" + request.getSplitMethod() + "' split method");
        }

        Map<Long, User> userMap = allUsers.stream()
                .collect(Collectors.toMap(User::getId, u -> u));

        List<ExpenseSplit> splits = new ArrayList<>();
        double totalAllocated = 0.0;
        double totalPercentage = 0.0;

        for (AddExpenseRequest.CustomSplitItem item : request.getCustomSplits()) {
            User user = userMap.get(item.getUserId());
            if (user == null) {
                throw new NotFoundException("User not found with id: " + item.getUserId());
            }

            double shareAmount;
            if (isPercentage) {
                totalPercentage += item.getAmount();
                shareAmount = roundToTwoDecimals(request.getAmount() * (item.getAmount() / 100.0));
            } else {
                shareAmount = roundToTwoDecimals(item.getAmount());
            }

            totalAllocated += shareAmount;

            splits.add(ExpenseSplit.builder()
                    .expense(expense)
                    .user(user)
                    .shareAmount(shareAmount)
                    .status(user.getId().equals(paidByUser.getId()) ? STATUS_PAID : STATUS_UNPAID)
                    .build());
        }

        if (isPercentage) {
            if (Math.abs(totalPercentage - 100.0) > ROUNDING_TOLERANCE) {
                throw new NameValueRequiredException("customSplits percentages must add up to 100. Got: " + totalPercentage);
            }
        } else {
//            if (Math.abs(totalAllocated - request.getAmount()) > ROUNDING_TOLERANCE) {
//                throw new NameValueRequiredException(
//                        "customSplits amounts (" + totalAllocated + ") must add up to the total expense amount (" + request.getAmount() + ")");
//            }
        }

        return splits;
    }

    private double roundToTwoDecimals(double value) {
        return round(value * 100.0) / 100.0;
    }

    // ── MAPPERS ─────────────────────────────────────────────────────────────

    private ExpenseDTO toDTO(Expense expense) {
        List<ExpenseSplitDTO> splitDTOs = expense.getSplits() == null ? List.of() :
                expense.getSplits().stream().map(this::toSplitDTO).collect(Collectors.toList());

        return ExpenseDTO.builder()
                .id(expense.getId())
                .amount(expense.getAmount())
                .description(expense.getDescription())
                .category(expense.getCategory())
                .paidBy(expense.getPaidBy().getId())
                .paidByName(expense.getPaidBy().getName())
                .date(expense.getDate())
                .splitMethod(expense.getSplitMethod())
                .totalMembers(splitDTOs.size())
                .splits(splitDTOs)
                .createdAt(expense.getCreatedAt())
                .build();
    }

    private ExpenseSplitDTO toSplitDTO(ExpenseSplit split) {
        return ExpenseSplitDTO.builder()
                .id(split.getId())
                .expenseId(split.getExpense().getId())
                .userId(split.getUser().getId())
                .userName(split.getUser().getName())
                .shareAmount(split.getShareAmount())
                .status(split.getStatus())
                .build();
    }

    @Override
    public ReportResponse getReport(LocalDate fromDate, LocalDate toDate, Long userId) {
        if (fromDate == null || toDate == null) {
            throw new NameValueRequiredException("Both fromDate and toDate are required");
        }
        if (fromDate.isAfter(toDate)) {
            throw new NameValueRequiredException("fromDate cannot be after toDate");
        }

        List<Expense> candidateExpenses = (userId != null)
                ? expenseRepository.findAllByUserInvolvement(userId)
                : expenseRepository.findAllOrderByDateDesc(userId);

        List<Expense> inRange = candidateExpenses.stream()
                .filter(e -> {
                    LocalDate d = e.getDate();
                    return d != null && !d.isBefore(fromDate) && !d.isAfter(toDate);
                })
                .collect(Collectors.toList());

        double totalAmount = inRange.stream().mapToDouble(Expense::getAmount).sum();

        List<ExpenseDTO> dtos = inRange.stream().map(this::toDTO).collect(Collectors.toList());
        List<CategoryBreakdownDTO> breakdown = buildCategoryBreakdown(inRange);

        return ReportResponse.builder()
                .status(200)
                .message("success")
                .totalAmount(roundToTwoDecimals(totalAmount))   // ✅ fixed
                .totalExpenses(inRange.size())
                .expenses(dtos)
                .categoryBreakdown(breakdown)
                .build();
    }

    private List<CategoryBreakdownDTO> buildCategoryBreakdown(List<Expense> expenses) {
        Map<String, Double> totals = new java.util.LinkedHashMap<>();
        for (Expense e : expenses) {
            totals.merge(e.getCategory(), e.getAmount(), Double::sum);
        }
        double grand = totals.values().stream().mapToDouble(Double::doubleValue).sum();
        double safeGrand = grand == 0 ? 1 : grand;

        return totals.entrySet().stream()
                .sorted((a, b) -> Double.compare(b.getValue(), a.getValue()))
                .map(entry -> CategoryBreakdownDTO.builder()
                        .category(entry.getKey())
                        .amount(roundToTwoDecimals(entry.getValue()))   // ✅ fixed
                        .percentage((int) Math.round((entry.getValue() / safeGrand) * 100))  // ✅ explicit Math.round, unambiguous
                        .build())
                .collect(Collectors.toList());
    }

    @Override
        public Response deleteExpense(Long expenseId) {
            Expense expense = expenseRepository.findById(expenseId)
                    .orElseThrow(() -> new NotFoundException("Expense not found with id: " + expenseId));

            expenseRepository.delete(expense);

            return Response.builder()
                    .status(200)
                    .message("Expense deleted successfully")
                    .build();
          }
}
