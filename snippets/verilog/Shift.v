module Shift #(
    parameter N = 3,
    parameter W = 8
) (
    input wire clk,
    input wire rst,
    input wire [W-1:0] d,
    output wire [W-1:0] q
);
    wire [W-1:0] taps [0:N];
    assign taps[0] = d;
    genvar i;
    generate
        for (i = 0; i < N; i = i + 1) begin : stage
            reg [W-1:0] r;
            always @(posedge clk) begin
                if (rst) r <= {W{1'b0}};
                else r <= taps[i];
            end
            assign taps[i + 1] = r;
        end
    endgenerate
    assign q = taps[N];
endmodule
