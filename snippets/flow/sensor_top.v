`timescale 1ns / 1ns
// Hand-written Verilog that instantiates `Accumulate`, emitted by `wire verilog`.
module sensor_top (
    input wire clk_25m,
    input wire rst_n,
    input wire adc_valid,
    input wire [11:0] adc_data,
    output wire adc_ready,
    output wire sum_valid,
    output wire [15:0] sum
);
    Accumulate acc (
        .pclk(clk_25m),
        .prst_n(rst_n),
        .s_axis_tvalid(adc_valid),
        .s_axis_tdata(adc_data),
        .s_axis_tready(adc_ready),
        .m_axis_tvalid(sum_valid),
        .m_axis_tdata(sum),
        .m_axis_tready(1'b1)
    );
endmodule
