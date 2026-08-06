package roomSplit.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class SettlementMatrixDTO {
    private Long userId;
    private String name;
    private String initials;
    private String color;
    private Double paid;
    private Double share;
    private Double net;
    private boolean isYou;
}
