`timescale 1ns / 1ns
// Follows `in` once it has held one level for CYCLES clock cycles.
module debounce #(
    parameter CYCLES = 16
) (
    input wire clk,
    input wire rst,
    input wire in,
    output reg out
);
    localparam W = $clog2(CYCLES + 1);
    reg [W-1:0] stable;
    always @(posedge clk) begin
        if (rst) begin
            stable <= 0;
            out <= 1'b0;
        end else if (in == out) begin
            stable <= 0;
        end else if (stable == CYCLES[W-1:0] - 1'b1) begin
            stable <= 0;
            out <= in;
        end else begin
            stable <= stable + 1'b1;
        end
    end
endmodule
