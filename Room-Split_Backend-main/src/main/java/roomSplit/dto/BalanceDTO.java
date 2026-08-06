package roomSplit.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class BalanceDTO {
    private Long userId;
    private String userName;
    private String userInitials;
    private String userColor;
    private Double amount;
    private String direction; // "owe" | "receive"
    private String status;    // "pending" | "settled"
}