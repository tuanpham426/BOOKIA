package com.example.borrow_service;

import static org.assertj.core.api.Assertions.assertThat;

import com.example.borrow_service.service.FeeCalculator;
import org.junit.jupiter.api.Test;

class FeeCalculatorTests {
  @Test
  void feeIsThreePercentPerWeekWithMinimumAndRoundedUpToThousand() {
    assertThat(FeeCalculator.borrowFee(189000, 14)).isEqualTo(12000); // 5.670 x 2 tuần = 11.340
    assertThat(FeeCalculator.borrowFee(65000, 7)).isEqualTo(3000); // 1.950 < mức tối thiểu
    assertThat(FeeCalculator.borrowFee(320000, 30)).isEqualTo(48000); // 9.600 x 5 tuần
    assertThat(FeeCalculator.borrowFee(0, 0)).isEqualTo(3000); // ít nhất một tuần
  }

  @Test
  void exactBoundaryIsNotRoundedUpBecauseOfFloatingPoint() {
    assertThat(FeeCalculator.borrowFee(100000, 7)).isEqualTo(3000); // đúng 3.000đ
    assertThat(FeeCalculator.borrowFee(100001, 7)).isEqualTo(4000); // 3.000,03đ làm tròn lên
  }

  @Test
  void referenceMatchesFrontendFormat() {
    assertThat(FeeCalculator.reference(12)).isEqualTo("BOOKIA PM00012");
  }
}
