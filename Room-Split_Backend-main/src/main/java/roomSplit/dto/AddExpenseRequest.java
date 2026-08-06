package roomSplit.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.List;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class AddExpenseRequest {

    @NotNull(message = "Amount is required")
    @Positive(message = "Amount must be greater than zero")
    private Double amount;

    @NotBlank(message = "Description is required")
    private String description;

    @NotBlank(message = "Category is required")
    private String category;

    @NotNull(message = "PaidBy (user id) is required")
    private Long paidBy;

    @NotNull(message = "Date is required")
    private LocalDate date;

    @NotBlank(message = "Split method is required")
    private String splitMethod;

    @Valid
    private List<CustomSplitItem> customSplits;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CustomSplitItem {
        @NotNull(message = "userId is required for each custom split")
        private Long userId;

        @NotNull(message = "amount is required for each custom split")
        @Positive(message = "Custom split amount must be greater than zero")
        private Double amount;
    }
}
