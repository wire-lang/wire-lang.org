module Reg (
    input wire clk,
    input wire rst,
    input wire en,
    input wire [7:0] d,
    output wire [7:0] q
);
    reg [7:0] r;
    always @(posedge clk) begin
        if (rst) r <= 8'd0;
        else if (en) r <= d;
    end
    assign q = r;
endmodule
