`timescale 1ns / 1ns
module dsp_mul #(
    parameter REGISTERED = 0
) (
    input wire clk,
    input wire [15:0] a,
    input wire [15:0] b,
    output wire [31:0] p
);
    wire [31:0] product = a * b;
    reg [31:0] held;
    always @(posedge clk) held <= product;
    assign p = REGISTERED ? held : product;
endmodule
